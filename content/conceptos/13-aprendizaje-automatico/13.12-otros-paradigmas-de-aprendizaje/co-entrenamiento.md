---
id: co-entrenamiento
titulo: Co-entrenamiento
titulo_en: Co-training
alias:
  - co-training
  - aprendizaje con dos vistas
modulo: 13
submodulo: '13.12'
orden: 3
nivel: intermedio
prerrequisitos:
  - autoentrenamiento
  - independencia-condicional
relaciones:
  - tipo: relacionado
    id: propagacion-de-etiquetas
  - tipo: generaliza
    id: autoentrenamiento
etiquetas:
  - aprendizaje semisupervisado
  - vistas múltiples
  - pseudoetiquetas
  - independencia condicional
resumen: >
  Método semisupervisado con dos clasificadores, cada uno entrenado con una vista distinta de los
  datos, que se etiquetan ejemplos mutuamente: lo que uno aprende con seguridad se vuelve dato de
  entrenamiento para el otro.
formula: 'h_1(\mathbf{x}^{(1)}) \ \text{etiqueta ejemplos para } h_2, \quad h_2(\mathbf{x}^{(2)}) \ \text{etiqueta ejemplos para } h_1'
visualizacion:
  componente: SemiSupervisedViz
  parametros:
    modo: coentrenamiento
    conjunto: diagonal
    etiquetados: 1
    semilla: 2
referencias:
  - clave: murphy
publicado: true
---

## Intuición

Una página web se puede describir de dos maneras: por las palabras que contiene y por las palabras de los enlaces que apuntan hacia ella. Para decidir si es la página de un curso universitario basta cualquiera de las dos. Supongamos que hay un clasificador para cada descripción y muy pocas páginas etiquetadas. El clasificador de texto encuentra una página que dice claramente "temario, tareas, examen final" y la etiqueta como curso; para el clasificador de enlaces esa página es un ejemplo nuevo y valioso, porque quizá sus enlaces dicen algo que nunca había visto, como "materia del semestre".

Ese intercambio es el **co-entrenamiento**. Cada clasificador etiqueta solo los ejemplos en los que está más seguro según su propia vista, y esos ejemplos le enseñan al otro algo que no podría haber deducido por sí mismo. A diferencia del autoentrenamiento, donde un modelo aprende de sus propias predicciones y tiende a confirmar sus errores, aquí los errores de una vista tienen menos probabilidad de coincidir con los de la otra.

## Definición

:::definicion[Co-entrenamiento]
Cada ejemplo se describe con dos vistas, $\mathbf{x} = (\mathbf{x}^{(1)}, \mathbf{x}^{(2)})$. Se parte de un conjunto pequeño $L$ de ejemplos etiquetados y uno grande $U$ sin etiqueta. En cada ronda:

1. Se entrena $h_1$ con las vistas $\mathbf{x}^{(1)}$ de $L$ y se toma el ejemplo de $U$ en el que $h_1$ está más seguro; se pasa a $L$ con la etiqueta que predice $h_1$.
2. Se entrena $h_2$ con las vistas $\mathbf{x}^{(2)}$ del nuevo $L$ y se hace lo mismo.

El proceso termina cuando $U$ se vacía o se alcanza un número de rondas. La predicción final combina ambos clasificadores; si dan probabilidades, se suman sus logaritmos de momios,
$$
\log\frac{\hat{p}(1 \mid \mathbf{x})}{\hat{p}(0 \mid \mathbf{x})} = z_1\big(\mathbf{x}^{(1)}\big) + z_2\big(\mathbf{x}^{(2)}\big).
$$
:::

El método funciona bien bajo dos supuestos: que cada vista baste para clasificar y que, dada la clase, las dos vistas sean independientes. Con independencia condicional, un ejemplo elegido por ser extremo en la vista 1 es, para la vista 2, un ejemplo típico de su clase, y por eso informa sin sesgar.

:::figura[Dos nubes en diagonal, con un solo ejemplo etiquetado por clase: cada vista por separado empieza acertando en 86.7 % y 92.5 %, y tras etiquetar los 118 puntos con 3 errores sube a 96.7 % y 97.5 %.]{componente="SemiSupervisedViz"}
```yaml
modo: coentrenamiento
conjunto: diagonal
etiquetados: 1
semilla: 1
```
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}^{(1)}$, $\mathbf{x}^{(2)}$: las dos vistas, o grupos de variables, de un ejemplo.
- $L$: ejemplos con etiqueta; $U$: ejemplos sin etiqueta.
- $h_1$, $h_2$: clasificadores entrenados con la vista 1 y con la vista 2.
- $\hat{p}(c \mid \mathbf{x})$: probabilidad estimada de la clase $c$.
- $z_1$, $z_2$: logaritmos de momios de la clase 1 según cada clasificador.
- $m_0$, $m_1$: medias de cada clase en una vista; $s^2$: varianza común; $b$: frontera.
:::

## Cómo usar la visualización

Las dos coordenadas son las dos vistas. El clasificador $h_1$ solo ve $x_1$ y su frontera es la línea vertical verde; $h_2$ solo ve $x_2$ y su frontera es la horizontal rosa. Cada uno es un clasificador gaussiano de una variable: estima la media de cada clase y una varianza común, y su frontera queda a la mitad de las dos medias. En cada ronda los dos agregan un punto, resaltado, y el encabezado da la posición actual de las fronteras.

Con la semilla inicial, el único punto etiquetado de la clase 1 queda más abajo que el de la clase 0, así que $h_2$ empieza al revés y acierta solo en 7.5 % de los puntos. Desde la primera ronda, $h_1$ etiqueta puntos extremos en $x_1$, que tienen valores típicos de su clase en $x_2$, y para la ronda 10 $h_2$ ya acierta en 92.5 %. Al final, la combinación de ambos acierta en 98.3 %.

## Ejemplo

Se tienen ocho ejemplos con dos vistas. Solo $A = (-1.2,\ -0.8)$, de la clase 0, y $B = (1.0,\ 1.4)$, de la clase 1, tienen etiqueta. Los demás son $C = (-2.0,\ -0.5)$, $D = (2.2,\ 0.9)$, $E = (-0.6,\ -1.9)$, $F = (0.5,\ 2.0)$, $G = (0.2,\ -0.2)$ y $H = (-0.3,\ 0.4)$. Cada clasificador usa $z = \frac{m_1 - m_0}{s^2}(v - b)$ con $b = (m_0 + m_1)/2$, y con un ejemplo por clase toma $s^2 = 1$.

1. Ronda 1, $h_1$: $m_0 = -1.2$, $m_1 = 1.0$, $b = -0.1$, pendiente 2.2. El valor más extremo es el de $D$: $z_1 = 2.2(2.2 + 0.1) = 5.06$, así que $D$ recibe la clase 1.
2. Ronda 1, $h_2$, ya con $D$: $m_0 = -0.8$, $m_1 = (1.4 + 0.9)/2 = 1.15$, $s^2 = 0.125$, $b = 0.175$. El más extremo es $E$: $z_2 = 15.6(-1.9 - 0.175) = -32.37$, así que $E$ recibe la clase 0.
3. Ronda 2: $h_1$ tiene ahora $b = 0.35$ y elige $C$, con $z_1 = -13.06$, como clase 0; $h_2$ tiene $b = 0.042$ y elige $F$, con $z_2 = 10.75$, como clase 1.
4. Ronda 3: quedan $G$ y $H$, cerca de ambas fronteras. $h_1$ da a $H$ la clase 0, que es la correcta, y $h_2$ da a $G$ la clase 0 con $z_2 = -1.83$, aunque en realidad es de la clase 1.

Los cuatro ejemplos claros se etiquetan bien y solo se equivoca con el último, que es ambiguo en las dos vistas.

:::figura[El ejemplo de los ocho puntos: $h_1$ etiqueta $D$, $C$ y $H$; $h_2$ etiqueta $E$, $F$ y $G$. La cruz en $G$ marca el único error, en un punto cercano a las dos fronteras.]{componente="SemiSupervisedViz"}
```yaml
modo: coentrenamiento
datos:
  - { x: -1.2, y: -0.8, clase: 0, dada: true }
  - { x: 1.0, y: 1.4, clase: 1, dada: true }
  - { x: -2.0, y: -0.5, clase: 0 }
  - { x: 2.2, y: 0.9, clase: 1 }
  - { x: -0.6, y: -1.9, clase: 0 }
  - { x: 0.5, y: 2.0, clase: 1 }
  - { x: 0.2, y: -0.2, clase: 1 }
  - { x: -0.3, y: 0.4, clase: 0 }
```
:::

## Propiedades

- **Dos vistas suficientes e independientes:** si cada vista basta para clasificar y las vistas son condicionalmente independientes dada la clase, el co-entrenamiento puede aprender a partir de muy pocas etiquetas.
- **Vistas artificiales:** cuando los datos no traen dos vistas naturales se pueden partir las variables al azar o usar dos clasificadores distintos sobre las mismas variables; las garantías se debilitan.
- **Combinar ambas vistas:** al final, sumar los logaritmos de momios de los dos clasificadores suele superar a cada uno por separado.
- **Relación con el autoentrenamiento:** si las dos vistas son la misma, el método se reduce a dos copias del autoentrenamiento.

:::figura[Dos nubes en diagonal con 2 ejemplos etiquetados por clase: al terminar, cada vista acierta en 95.8 % y 96.7 %, y su combinación en 99.2 %.]{componente="SemiSupervisedViz"}
```yaml
modo: coentrenamiento
conjunto: diagonal
etiquetados: 2
semilla: 5
```
:::

## Errores comunes

- **Usar una vista que no distingue las clases.** Si una vista no tiene información, su clasificador etiqueta casi al azar y sus errores contaminan al otro.
- **Ignorar la dependencia entre vistas.** Si las dos vistas cometen los mismos errores, el intercambio no aporta información nueva y el método se comporta como el autoentrenamiento.
- **Etiquetar todo hasta el final.** Los últimos ejemplos son los más ambiguos para ambas vistas; detenerse antes suele evitar los errores que más dañan.

:::figura[Dos nubes separadas solo en $x_1$: la vista $x_2$ no distingue las clases y $h_2$ acierta en 45.8 %. Sus pseudoetiquetas acumulan 26 errores al final, y la combinación termina en 85.8 %, peor que $h_1$ solo, con 92.5 %.]{componente="SemiSupervisedViz"}
```yaml
modo: coentrenamiento
conjunto: manchas
etiquetados: 1
semilla: 2
```
:::

## Conexiones

El co-entrenamiento extiende el [[autoentrenamiento]] a dos clasificadores que se corrigen mutuamente, y su justificación descansa en la [[independencia-condicional]] de las vistas dada la clase. La [[propagacion-de-etiquetas]] aprovecha los datos sin etiqueta de otra manera, por la geometría del conjunto completo.

## Formulario

:::formula[Clasificador gaussiano de una vista]
$$
z(v) = \frac{m_1 - m_0}{s^2}\,(v - b), \qquad b = \frac{m_0 + m_1}{2}
$$

- $v$: valor del ejemplo en la vista; $m_0$, $m_1$: medias de cada clase en esa vista.
- $s^2$: varianza común de las clases, estimada con los ejemplos etiquetados.
- $b$: frontera de decisión; $z(v)$: logaritmo de momios de la clase 1. Su signo da la clase y su tamaño, la seguridad.
:::

:::formula[Ejemplo elegido en cada ronda]
$$
j^{*} = \arg\max_{j \in U} \big| z(v_j) \big|
$$

- $U$: ejemplos sin etiqueta; $v_j$: valor del ejemplo $j$ en la vista del clasificador.
- $j^{*}$: el ejemplo en el que el clasificador está más seguro; recibe la clase que indica el signo de $z$.
:::

:::formula[Combinación de las vistas]
$$
\log\frac{\hat{p}(1 \mid \mathbf{x})}{\hat{p}(0 \mid \mathbf{x})} = z_1\big(\mathbf{x}^{(1)}\big) + z_2\big(\mathbf{x}^{(2)}\big)
$$

- $z_1$, $z_2$: logaritmos de momios de cada clasificador; $\hat{p}(c \mid \mathbf{x})$: probabilidad combinada de la clase $c$.
- La suma es exacta cuando las vistas son condicionalmente independientes dada la clase y las clases son igual de probables.
:::
