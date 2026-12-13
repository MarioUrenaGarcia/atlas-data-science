---
id: supervision-debil
titulo: Supervisión débil
titulo_en: Weak supervision
alias:
  - weak supervision
  - funciones de etiquetado
  - etiquetado programático
modulo: 13
submodulo: '13.12'
orden: 5
nivel: intermedio
prerrequisitos:
  - teorema-de-bayes
  - independencia-condicional
relaciones:
  - tipo: relacionado
    id: aprendizaje-activo
  - tipo: relacionado
    id: autoentrenamiento
etiquetas:
  - etiquetas ruidosas
  - funciones de etiquetado
  - votación ponderada
  - cobertura
resumen: >
  Forma de obtener etiquetas de entrenamiento sin etiquetar a mano: reglas aproximadas votan por una
  clase o se abstienen, y sus votos se combinan, ponderados por su exactitud, en etiquetas ruidosas.
formula: '\tilde{y} = \operatorname{signo}\Big(\sum_j w_j\, \lambda_j(\mathbf{x})\Big), \quad w_j = \log\frac{a_j}{1 - a_j}'
visualizacion:
  componente: SemiSupervisedViz
  parametros:
    modo: supervision-debil
    conjunto: manchas
    puntos: 160
    semilla: 3
referencias:
  - clave: murphy
publicado: true
---

## Intuición

Un hospital quiere un modelo que detecte en las notas médicas si el paciente fuma, pero no tiene miles de notas revisadas. Sí tiene expertos que saben reglas útiles: "si la nota dice cajetillas por día, fuma", "si dice nunca ha fumado, no fuma", "si menciona enfisema, probablemente fuma". Ninguna regla cubre todas las notas y ninguna es infalible, pero escribirlas toma minutos.

La **supervisión débil** convierte esas reglas en etiquetas. Cada regla, llamada función de etiquetado, vota por una clase en los ejemplos que reconoce y se abstiene en los demás. Los votos se combinan: si las reglas fueran igual de confiables bastaría una mayoría, pero conviene dar más peso a las reglas que aciertan más. El resultado es un conjunto grande de etiquetas ruidosas con el que se entrena el modelo final.

## Definición

:::definicion[Supervisión débil con funciones de etiquetado]
Una función de etiquetado $\lambda_j$ asigna a cada ejemplo $\mathbf{x}$ un voto $\lambda_j(\mathbf{x}) \in \{-1, 0, 1\}$: $1$ para la clase 1, $-1$ para la clase 0 y $0$ si se abstiene. Su **cobertura** es la fracción de ejemplos en los que no se abstiene y su **exactitud** $a_j$ es la fracción de aciertos entre ellos. Con $m$ funciones, la etiqueta débil de $\mathbf{x}$ es
$$
\tilde{y} = \operatorname{signo}\Big(\sum_{j=1}^{m} w_j\, \lambda_j(\mathbf{x})\Big),
$$
con $w_j = 1$ en la **votación por mayoría** y
$$
w_j = \log\frac{a_j}{1 - a_j}
$$
en la **votación ponderada**. Si todas se abstienen o la suma vale cero, el ejemplo queda sin etiqueta.
:::

Los pesos logarítmicos salen del teorema de Bayes: si las funciones se equivocan de forma independiente dada la clase, las clases son igual de probables y ni la exactitud ni las abstenciones de cada función dependen de la clase, la suma ponderada es el logaritmo de los momios de la clase 1 dados los votos. En la práctica las exactitudes no se conocen; un modelo de etiquetas las estima a partir de los acuerdos y desacuerdos entre funciones. La visualización usa las exactitudes verdaderas para mostrar el efecto del peso.

:::figura[Las mismas cuatro reglas combinadas con pesos: la regla de $y$, que acierta en 40.0 %, recibe peso negativo, $-0.41$, y la votación ponderada etiqueta todos los puntos con 85.0 % de acierto, contra 82.3 % de la mayoría simple.]{componente="SemiSupervisedViz"}
```yaml
modo: supervision-debil
conjunto: manchas
puntos: 160
semilla: 3
combinacion: ponderada
```
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}$: ejemplo sin etiqueta; $\lambda_j$: función de etiquetado $j$; $m$: número de funciones.
- $\lambda_j(\mathbf{x}) \in \{-1, 0, 1\}$: voto por la clase 0, abstención o voto por la clase 1.
- $a_j$: exactitud de la función $j$ en los ejemplos que cubre; $w_j$: su peso.
- $\log$: logaritmo natural; $\operatorname{signo}$: $+1$ si el argumento es positivo y $-1$ si es negativo.
- $\tilde{y}$: etiqueta débil, con $+1$ para la clase 1 y $-1$ para la clase 0.
- $y$: clase verdadera; $P$: probabilidad.
:::

## Cómo usar la visualización

Hay 160 puntos de dos nubes, sin ninguna etiqueta hecha a mano. Cuatro reglas, dibujadas como líneas punteadas, votan: $\lambda_1$ vota 1 si $x_1 > 0.8$, $\lambda_2$ vota 0 si $x_1 < -0.8$, $\lambda_3$ vota 1 si $x_2 > 0.6$ y $\lambda_4$ vota 1 si $x_1 + x_2 > 0$ y 0 si no. Cada paso agrega una regla; los puntos toman el color de su etiqueta débil, quedan grises si nadie vota y llevan cruz si la etiqueta es incorrecta. Los valores dan la cobertura y la exactitud de cada regla y de la combinación.

Con la semilla inicial, las dos primeras reglas cubren 60.0 % de los puntos con 97.9 % de acierto. La tercera regla es casi al azar: con mayoría simple baja el acierto a 88.8 %. La cuarta cubre todo pero se equivoca más: la mayoría termina con 98.8 % de cobertura y 82.3 % de acierto. Cambia a la votación ponderada y observa que, con tres reglas, el acierto es 93.6 %.

## Ejemplo

Con los 160 puntos de la figura, las exactitudes de las reglas son $a_1 = 0.981$, $a_2 = 0.976$, $a_3 = 0.400$ y $a_4 = 0.819$, de modo que $w_1 = 3.97$, $w_2 = 3.71$, $w_3 = \log(0.4/0.6) = -0.41$ y $w_4 = \log(0.819/0.181) = 1.51$.

1. Punto $(-0.7,\ 0.65)$: $\lambda_1$ y $\lambda_2$ se abstienen, $\lambda_3$ vota 1 porque $0.65 > 0.6$ y $\lambda_4$ vota 0 porque $-0.7 + 0.65 = -0.05 < 0$.
2. Mayoría: un voto por cada clase, empate; el punto queda sin etiqueta.
3. Ponderada: $-0.41 \cdot 1 + 1.51 \cdot (-1) = -1.92 < 0$, así que la etiqueta débil es la clase 0. El voto de $\lambda_3$, que acierta menos que una moneda, incluso empuja hacia la clase contraria a la que dice.
4. Punto $(1.2,\ -0.3)$: $\lambda_1$ vota 1 y $\lambda_4$ vota 1 porque $1.2 - 0.3 > 0$; ambas combinaciones dan la clase 1, con suma ponderada $3.97 + 1.51 = 5.48$.

:::figura[El ejemplo: las cuatro reglas sobre los 160 puntos con votación por mayoría. El primer punto del ejemplo, en $(-0.7,\ 0.65)$, está en la zona donde solo votan $\lambda_3$ y $\lambda_4$ y la mayoría empata. Los dos puntos grises son empates: uno en esa zona, en $(-0.79,\ 0.61)$, y otro en $(0.87,\ -1.23)$, donde $\lambda_1$ y $\lambda_4$ se contradicen. La votación ponderada etiqueta ambos, y bien.]{componente="SemiSupervisedViz"}
```yaml
modo: supervision-debil
conjunto: manchas
puntos: 160
semilla: 3
combinacion: mayoria
contexto: Cada punto es una nota médica representada con dos variables; las reglas son las de un experto.
```
:::

## Propiedades

- **Cobertura contra exactitud:** las reglas precisas cubren poco y las que cubren mucho se equivocan más; combinarlas busca lo mejor de ambas.
- **Peso de una regla al azar:** una regla con exactitud 0.5 recibe peso $\log 1 = 0$ y no influye; una con exactitud menor que 0.5 recibe peso negativo.
- **Independencia de los errores:** los pesos $\log(a_j/(1 - a_j))$ son óptimos cuando los errores de las reglas son independientes dada la clase; si dos reglas son casi copias, su opinión cuenta dos veces.
- **Ruido en el entrenamiento:** el modelo final se entrena con etiquetas ruidosas; suele generalizar más allá de las reglas porque aprende de todas las variables, no solo de las que miran las reglas.

:::figura[Con otra semilla, la regla de $x_2$ acierta exactamente en 50.0 % de los puntos que cubre: su peso es $\log 1 = 0$ y la votación ponderada la ignora.]{componente="SemiSupervisedViz"}
```yaml
modo: supervision-debil
conjunto: manchas
puntos: 160
semilla: 5
combinacion: ponderada
```
:::

## Errores comunes

- **Tratar las etiquetas débiles como verdaderas.** Siempre tienen errores; para medir el modelo final hace falta un conjunto pequeño etiquetado a mano.
- **Dar el mismo peso a todas las reglas.** Una regla mala, con mayoría simple, puede deshacer el trabajo de las buenas.
- **Escribir reglas redundantes.** Varias versiones de la misma idea no agregan información y, si se tratan como independientes, inflan su influencia.

:::figura[Con nubes más traslapadas las reglas se equivocan más: aun con votación ponderada, 20 % de las etiquetas débiles son incorrectas (exactitud 80.0 % con cobertura total).]{componente="SemiSupervisedViz"}
```yaml
modo: supervision-debil
conjunto: manchas
puntos: 160
ruido: 0.4
semilla: 3
combinacion: ponderada
```
:::

## Conexiones

Los pesos de la votación ponderada salen del [[teorema-de-bayes]] bajo [[independencia-condicional]] de los errores dada la clase. Como el [[aprendizaje-activo]], la supervisión débil busca reducir el costo de etiquetar, pero cambia personas por reglas; como el [[autoentrenamiento]], produce etiquetas que no son verdaderas y deben tratarse con cuidado.

## Formulario

:::formula[Etiqueta débil]
$$
\tilde{y} = \operatorname{signo}\Big(\sum_{j=1}^{m} w_j\, \lambda_j(\mathbf{x})\Big)
$$

- $\lambda_j(\mathbf{x}) \in \{-1, 0, 1\}$: voto de la función $j$, con 0 para la abstención; $m$: número de funciones.
- $w_j$: peso de la función; $w_j = 1$ en la votación por mayoría.
- $\tilde{y} = 1$ indica la clase 1 y $\tilde{y} = -1$ la clase 0; si la suma es cero no hay etiqueta.
:::

:::formula[Peso por exactitud]
$$
w_j = \log\frac{a_j}{1 - a_j}
$$

- $a_j$: exactitud de la función $j$ en los ejemplos que cubre; $\log$: logaritmo natural.
- Vale 0 si $a_j = 0.5$ y es negativo si $a_j < 0.5$.
:::

:::formula[Momios de la clase dados los votos]
$$
\log\frac{P(y = 1 \mid \lambda_1, \dots, \lambda_m)}{P(y = 0 \mid \lambda_1, \dots, \lambda_m)} = \sum_{j=1}^{m} w_j\, \lambda_j
$$

- $y$: clase verdadera; $P$: probabilidad condicional dados los votos.
- Vale cuando los errores de las funciones son independientes dada la clase, las clases son igual de probables, la exactitud de cada función no depende de la clase y sus abstenciones no dan información sobre la clase.
:::
