---
id: importancia-de-variables-en-bosques-aleatorios
titulo: Importancia de variables en bosques aleatorios
titulo_en: Variable importance in random forests
alias:
  - importancia por impureza
  - importancia por permutación
  - MDI
  - disminución media de la impureza
  - feature importance
modulo: 13
submodulo: '13.7.1'
orden: 5
nivel: intermedio
prerrequisitos:
  - error-fuera-de-bolsa
relaciones:
  - tipo: relacionado
    id: correlacion-de-pearson
  - tipo: contrasta
    id: correlacion-no-implica-causalidad
etiquetas:
  - métodos de ensamble
  - importancia de variables
  - interpretabilidad
  - impureza de Gini
  - permutación
resumen: >
  Dos medidas de cuánto usa un bosque cada variable: la reducción total de impureza de sus cortes y
  el aumento del error cuando se barajan sus valores; la segunda evita el sesgo de la primera.
formula: '\text{PI}(x_j) = \text{Err}\big(\mathbf{X}^{(j)}_{\text{barajada}}\big) - \text{Err}(\mathbf{X})'
visualizacion:
  componente: RandomForestLab
  parametros:
    modo: importancia
    conjunto: lunas
    extras:
      - ruido
      - ruido-binario
      - copia-x1
    variables:
      - x₁
      - x₂
      - ruido
      - moneda
      - copia de x₁
    semilla: 4
referencias:
  - clave: hastie-esl
    capitulo: '15'
  - clave: molnar
publicado: true
---

## Intuición

Un bosque de cien árboles no se puede leer como un solo árbol, pero sí se le puede preguntar qué variables usa. Hay dos maneras naturales de hacerlo.

La primera es llevar la cuenta durante el entrenamiento: cada vez que un corte usa una variable y deja los grupos más puros, esa variable gana puntos. Al final, la variable con más puntos es la que más ordenó los datos. Es rápida, pero tiene una trampa: una variable con muchos valores distintos ofrece muchos umbrales para probar, y por puro azar alguno de ellos parece útil, aunque la variable no tenga relación con la clase.

La segunda es un experimento con el modelo ya entrenado: se toma un conjunto de datos que el bosque no usó, se revuelven al azar los valores de una sola variable, como si se barajara esa columna, y se mide cuánto empeora el error. Si la variable era importante, el bosque se equivoca mucho más; si no, el error casi no cambia. Esta prueba juzga a la variable por lo que aporta a las predicciones, no por cuántas veces se usó.

## Definición

:::definicion[Importancia por impureza (MDI)]
Para la variable $x_j$, se suman las reducciones de impureza $\Delta G$ de todos los cortes que la usan, divididas entre el número de ejemplos $n$ de cada árbol, y se promedian sobre los $B$ árboles:
$$
\text{MDI}(x_j) = \frac{1}{B}\sum_{b=1}^{B}\ \sum_{t \in T_b,\ v(t) = j} \frac{\Delta G_t}{n}.
$$
Usualmente se normaliza para que las importancias sumen 1.
:::

:::definicion[Importancia por permutación (PI)]
Sea $\text{Err}(\mathbf{X})$ el error del bosque en un conjunto de prueba con matriz de variables $\mathbf{X}$. Sea $\mathbf{X}^{(j)}_{\text{barajada}}$ la misma matriz con la columna $j$ permutada al azar. La importancia por permutación es el aumento del error
$$
\text{PI}(x_j) = \text{Err}\big(\mathbf{X}^{(j)}_{\text{barajada}}\big) - \text{Err}(\mathbf{X}),
$$
promediado sobre varias permutaciones.
:::

Barajar una columna conserva la distribución de esa variable pero rompe su relación con la clase y con las demás variables. Una importancia por permutación cercana a 0, o incluso negativa por azar, indica que el bosque no depende de la variable. Breiman propuso calcularla con los ejemplos fuera de bolsa de cada árbol; la visualización usa un conjunto de prueba aparte, que es lo más común en la práctica.

:::nota[Qué significa cada símbolo]
- $x_j$: la variable $j$; $B$: número de árboles; $n$: número de ejemplos de entrenamiento.
- $T_b$: conjunto de nodos de corte del árbol $b$; $v(t)$: variable que usa el corte $t$.
- $\Delta G_t$: reducción de impureza de Gini ponderada del corte $t$.
- $\text{MDI}(x_j)$: importancia por impureza (mean decrease in impurity).
- $\mathbf{X}$: matriz de variables del conjunto de prueba; $\mathbf{X}^{(j)}_{\text{barajada}}$: la misma matriz con la columna $j$ permutada.
- $\text{Err}(\cdot)$: proporción de ejemplos mal clasificados por el bosque.
- $\text{PI}(x_j)$: importancia por permutación, en la visualización en puntos porcentuales.
:::

## Cómo usar la visualización

El bosque se entrena con 200 puntos y cinco variables: $x_1$ y $x_2$ determinan la clase; "ruido" es una variable continua sin relación con la clase; "moneda" vale 0 o 1 al azar; "copia de $x_1$" es $x_1$ más un poco de ruido. Las barras verdes son la importancia por impureza, lista desde el inicio. En cada paso se baraja una variable en los 600 puntos de prueba: el plano muestra 200 de ellos con esa columna barajada y una cruz en cada error, y aparece la barra de permutación de esa variable.

Con la semilla inicial el error sin barajar es 8.7 %. Barajar $x_2$ lo sube 25.5 puntos y barajar $x_1$ 9.8 puntos; en el plano los puntos se desplazan y se llenan de cruces. Observa que "ruido" recibe 0.093 de importancia por impureza, trece veces más que "moneda", aunque barajar cualquiera de las dos no cambia el error.

## Ejemplo

Una clínica clasifica a 200 pacientes como en riesgo o sin riesgo a partir de su glucosa y su presión arterial, ambas estandarizadas. Por descuido, la tabla también incluye el número de expediente, que no tiene relación con la salud. Se entrena un bosque de 100 árboles con $m = 1$ y se evalúa con 600 pacientes nuevos; el error es 13.8 %.

1. **Importancia por impureza.** Glucosa 0.457, presión 0.375 y número de expediente 0.168. El expediente recibe casi la sexta parte del total: tiene 200 valores distintos y sus cortes reducen la impureza de las muestras de entrenamiento por casualidad.
2. **Importancia por permutación.** Al barajar la glucosa el error sube de 13.8 % a 35.9 % (22.1 puntos); al barajar la presión, 18.7 puntos; al barajar el expediente, solo 0.8 puntos.
3. **Conclusión.** Las dos medidas ordenan igual las variables útiles, pero solo la permutación revela que el expediente no sirve para predecir.

:::figura[Pacientes clasificados con glucosa, presión y número de expediente: la impureza le da al expediente 0.168, pero barajarlo sube el error solo 0.8 puntos, contra 22.1 de la glucosa y 18.7 de la presión.]{componente="RandomForestLab"}
```yaml
modo: importancia
conjunto: circulo
ruido: 0.15
extras:
  - ruido
variables:
  - glucosa
  - presión
  - expediente
clases:
  - en riesgo
  - sin riesgo
semilla: 8
contexto: Cada punto es un paciente; las coordenadas son su glucosa y su presión arterial estandarizadas.
```
:::

## Propiedades

- **Sesgo de la importancia por impureza.** Favorece a las variables con muchos valores distintos. Con una variable continua de ruido y una binaria de ruido, la continua recibe 0.103 y la binaria 0.009, aunque ninguna informa; sus importancias por permutación son -0.3 y 0.0 puntos.

:::figura[Dos variables de ruido, una continua y una binaria: la impureza le da 0.103 a la continua y 0.009 a la binaria; barajarlas cambia el error en -0.3 y 0.0 puntos.]{componente="RandomForestLab"}
```yaml
modo: importancia
conjunto: lunas
extras:
  - ruido
  - ruido-binario
variables:
  - x₁
  - x₂
  - ruido
  - moneda
semilla: 4
```
:::

- **Variables correlacionadas se reparten la importancia.** Si se agrega una copia ruidosa de $x_1$, el bosque puede cortar por cualquiera de las dos. Sin la copia, barajar $x_1$ sube el error 19.5 puntos; con la copia presente, solo 12.6 puntos, porque la copia sigue aportando la información. En impureza, $x_1$ baja de 0.446 a 0.305 y la copia recibe 0.229.

:::figura[Con una copia ruidosa de x₁: la importancia por permutación de x₁ baja a 12.6 puntos y la copia recibe 3.1; la información de x₁ quedó repartida entre las dos.]{componente="RandomForestLab"}
```yaml
modo: importancia
conjunto: lunas
extras:
  - copia-x1
variables:
  - x₁
  - x₂
  - copia de x₁
semilla: 4
```
:::

- **Costo.** La importancia por impureza sale gratis del entrenamiento. La de permutación requiere predecir el conjunto de prueba una vez por variable y por repetición.
- **Escalas distintas.** La impureza normalizada suma 1; la permutación se mide en unidades del error y no tiene por qué sumar nada.

## Errores comunes

- **Leer la importancia como un efecto causal.** Indica cuánto depende el modelo de la variable para predecir, no qué pasaría al modificarla en el mundo real. Una variable puede ser importante solo porque está correlacionada con la causa verdadera.
- **Confiar en la importancia por impureza cuando hay variables de distinta naturaleza.** Variables continuas, identificadores o categóricas con muchos niveles salen infladas; en el ejemplo, el número de expediente.
- **Concluir que una variable no sirve porque su importancia por permutación es baja.** Si otra variable contiene la misma información, barajar una sola no daña al modelo. En la visualización principal la copia de $x_1$ recibe solo 3.0 puntos aunque, sola, predeciría casi tan bien como $x_1$.

## Conexiones

Ambas medidas salen del [[algoritmo-del-bosque-aleatorio]]: la de impureza suma los $\Delta G$ de sus cortes y la de permutación usa datos que el bosque no vio, como el [[error-fuera-de-bolsa]]. Su lectura exige cuidado con la [[correlacion-de-pearson]] entre variables, que reparte la importancia, y con el principio de que la [[correlacion-no-implica-causalidad]]. Las ventajas de interpretación del bosque frente a otros modelos se discuten en [[bosque-aleatorio-ventajas-y-limitaciones]].

## Formulario

:::formula[Importancia por impureza]
$$
\text{MDI}(x_j) = \frac{1}{B}\sum_{b=1}^{B}\ \sum_{t \in T_b,\ v(t) = j} \frac{\Delta G_t}{n}
$$

- $B$: número de árboles; $T_b$: nodos de corte del árbol $b$; $v(t)$: variable del corte $t$.
- $\Delta G_t$: reducción de impureza ponderada del corte $t$; $n$: número de ejemplos de la muestra de cada árbol.
- Se normaliza dividiendo entre $\sum_k \text{MDI}(x_k)$ para que las importancias sumen 1.
:::

:::formula[Importancia por permutación]
$$
\text{PI}(x_j) = \text{Err}\big(\mathbf{X}^{(j)}_{\text{barajada}}\big) - \text{Err}(\mathbf{X})
$$

- $\mathbf{X}$: matriz de variables del conjunto de prueba; $\mathbf{X}^{(j)}_{\text{barajada}}$: la misma con la columna $j$ permutada al azar.
- $\text{Err}$: error de clasificación del bosque; el resultado se promedia sobre varias permutaciones.
:::

:::formula[Reducción de impureza de un corte]
$$
\Delta G_t = n_t\,G(t) - n_L\,G(t_L) - n_R\,G(t_R), \qquad G = 2\hat{p}(1-\hat{p})
$$

- $n_t$, $n_L$, $n_R$: ejemplos en el nodo y en sus hijos; $G$: impureza de Gini; $\hat{p}$: proporción de la clase 1.
:::
