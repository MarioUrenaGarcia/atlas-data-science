---
id: promedios-macro-micro-y-ponderado
titulo: Promedios macro, micro y ponderado
titulo_en: Macro, micro and weighted averages
alias:
  - promedio macro
  - promedio micro
  - F1 macro
  - métricas multiclase
modulo: 13
submodulo: '13.2'
orden: 12
nivel: basico
prerrequisitos:
  - f1-y-f-beta
relaciones:
  - tipo: relacionado
    id: matriz-de-confusion
etiquetas:
  - clasificación multiclase
  - clases desbalanceadas
  - F1 macro
  - F1 micro
  - promedios
resumen: >
  Tres maneras de resumir en un número una métrica calculada por clase. El macro da igual peso a cada
  clase, el micro junta todas las decisiones y el ponderado pesa cada clase por su tamaño.
formula: 'F_1^{\text{macro}} = \frac{1}{K}\sum_{c=1}^{K} F_1^{(c)}, \quad F_1^{\text{micro}} = \frac{\sum_c VP_c}{n}, \quad F_1^{\text{pond}} = \sum_{c=1}^{K} \frac{n_c}{n} F_1^{(c)}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: multiclase
    clases: [Rutina, Revisión, Fraude]
    valores:
      rara: 0.05
      recall3: 0.3
      recall1: 0.95
    casos:
      - nombre: 'Reclamaciones de seguros'
        descripcion: 'El fraude es 5 % de las reclamaciones y se detecta mal: el F1 micro sigue alto y el macro cae, porque el fraude pesa un tercio en él.'
        valores: {rara: 0.05, recall3: 0.3, recall1: 0.95}
      - nombre: 'Fraude bien detectado'
        descripcion: 'Si la sensibilidad en fraude sube a 0.9, el F1 macro se acerca al micro.'
        valores: {rara: 0.05, recall3: 0.9, recall1: 0.95}
      - nombre: 'Fraude frecuente'
        descripcion: 'Con 25 % de fraude mal detectado, el problema ya se ve también en el micro y en el ponderado.'
        valores: {rara: 0.25, recall3: 0.3, recall1: 0.95}
referencias:
  - clave: murphy
  - clave: james-isl
publicado: true
---

## Intuición

Una aseguradora clasifica reclamaciones en tres tipos: de rutina, que se pagan directo; de revisión, que pasan a un ajustador; y de fraude, que van a una investigación. El fraude es raro, pero es la clase que más importa detectar. Para cada clase se puede calcular la precisión, la sensibilidad y el F1, pero al final se quiere un solo número para comparar modelos. Hay tres maneras de promediar, y dan respuestas muy distintas.

El promedio macro calcula la métrica en cada clase y la promedia con pesos iguales: el fraude cuenta un tercio aunque sea el 5 % de los casos, y si se detecta mal, el promedio cae. El promedio micro junta todas las decisiones en una sola cuenta: como casi todas las reclamaciones son de rutina, queda dominado por esa clase; en clasificación multiclase con una sola etiqueta por caso, el F1 micro es exactamente la exactitud. El ponderado promedia por clase pero pesa cada una por su tamaño, y queda cerca del micro.

Elegir entre ellos es elegir qué importa: si todas las clases importan por igual, aunque sean raras, el macro; si importa el desempeño global sobre los casos, el micro.

## Definición

:::definicion[Promedios de una métrica por clase]
Sea $M^{(c)}$ una métrica binaria, como el F1, calculada tratando la clase $c$ como positiva y las demás como negativas, para $c = 1, \dots, K$, y sea $n_c$ el número de casos de la clase $c$, con $n = \sum_c n_c$. Entonces
$$
M^{\text{macro}} = \frac{1}{K}\sum_{c=1}^{K} M^{(c)}, \qquad M^{\text{pond}} = \sum_{c=1}^{K} \frac{n_c}{n} M^{(c)}.
$$
El promedio **micro** suma las cuentas de todas las clases antes de calcular la métrica; para el F1 con una etiqueta por caso,
$$
F_1^{\text{micro}} = \frac{\sum_c VP_c}{n} = \text{exactitud}.
$$
:::

:::nota[Qué representa cada elemento]
- $M^{(c)}$ = qué tan bien se identifica una clase de reclamación.
- $n_c$ = cuántas reclamaciones de esa clase hay.
- $VP_c$ = reclamaciones de la clase $c$ clasificadas correctamente.
:::

:::nota[Qué hace cada parámetro]
- **$\pi_3$, proporción de la clase rara:** si disminuye, la clase rara pesa menos en el micro y el ponderado, pero sigue pesando $1/K$ en el macro.
- **$R_3$, sensibilidad en la clase rara:** si baja, el macro cae mucho más que los otros dos promedios.
- **$R_1$, sensibilidad en la clase común:** domina el micro y el ponderado.
:::

:::nota[Qué significa cada símbolo]
- $K$: número de clases; $c$: una clase; $n_c$: casos de la clase $c$; $n$: total.
- $M^{(c)}$: métrica de la clase $c$; $F_1^{(c)}$: su F1; $VP_c$: aciertos de la clase $c$.
:::

## Cómo usar la visualización

Las barras son el F1 de cada clase, con el número de casos debajo; las líneas punteadas son los tres promedios. La tabla de abajo es la matriz de confusión de tres clases, con las filas como clase real. Los controles fijan la proporción de la clase rara y la sensibilidad en las clases rara y común; los fallos se reparten entre las otras clases. El botón de reinicio lleva a 0 la sensibilidad de la clase rara y la reproducción la sube hasta el valor elegido.

Baja la sensibilidad en fraude y observa que solo la línea macro cae de forma notable. Sube la proporción de fraude y observa que el micro también reacciona. Comprueba en la tabla que el micro es la suma de la diagonal entre el total.

## Ejemplo

La matriz de confusión de 160 reclamaciones, con filas reales y columnas predichas, es: rutina $(90, 5, 5)$, revisión $(4, 40, 6)$ y fraude $(3, 2, 5)$.

1. Rutina: precisión $90/97 \approx 0.928$, sensibilidad $90/100 = 0.9$, $F_1 \approx 0.914$.
2. Revisión: precisión $40/47 \approx 0.851$, sensibilidad $40/50 = 0.8$, $F_1 \approx 0.825$.
3. Fraude: precisión $5/16 \approx 0.313$, sensibilidad $5/10 = 0.5$, $F_1 \approx 0.385$.
4. Macro: $(0.914 + 0.825 + 0.385)/3 \approx 0.708$. Ponderado: $(100 \cdot 0.914 + 50 \cdot 0.825 + 10 \cdot 0.385)/160 \approx 0.853$.
5. Micro: la diagonal suma $90 + 40 + 5 = 135$, así que $F_1^{\text{micro}} = 135/160 \approx 0.844$, igual a la exactitud. El mal desempeño en fraude solo se ve claramente en el macro.

:::figura[Matriz del ejemplo: la tabla y las barras de las reclamaciones de rutina, revisión y fraude, con sus tres promedios.]{componente="MetricThreshold"}
```yaml
modo: multiclase
clases: [Rutina, Revisión, Fraude]
matriz: [[90, 5, 5], [4, 40, 6], [3, 2, 5]]
```
:::

## Propiedades

- **Micro igual a exactitud:** con una etiqueta por caso, la precisión, la sensibilidad y el F1 micro coinciden con la exactitud.
- **Macro sensible a clases raras:** cada clase pesa $1/K$, sin importar su tamaño.
- **Ponderado cerca del micro:** cuando una clase domina, ambos quedan cerca de su métrica.
- **Coinciden con clases equilibradas:** si todas las clases tienen el mismo tamaño, macro y ponderado son iguales.
- **Uno contra todos:** cada métrica por clase se calcula tratando esa clase como positiva y el resto como negativa.

:::figura[Fraude frecuente: con 25 % de fraude mal detectado, el micro y el ponderado bajan hasta acercarse al macro: 0.743, 0.715 y 0.674.]{componente="MetricThreshold"}
```yaml
modo: multiclase
clases: [Rutina, Revisión, Fraude]
valores:
  rara: 0.25
  recall3: 0.3
  recall1: 0.95
```
:::

## Errores comunes

- **Reportar un promedio sin decir cuál.** "F1 de 0.84" puede ser macro, micro o ponderado, con conclusiones opuestas.
- **Usar el micro cuando importan las clases raras.** Puede esconder que una clase entera se clasifica mal.
- **Comparar macro entre conjuntos con distintas clases.** Una clase pequeña y difícil cambia mucho el macro.
- **Promediar el F1 de cada clase y llamarlo F1 de la precisión y sensibilidad promedio.** El F1 de los promedios no es el promedio de los F1.

:::figura[Fraude bien detectado: con sensibilidad 0.9 en la clase rara, el promedio macro sube y se acerca al micro.]{componente="MetricThreshold"}
```yaml
modo: multiclase
clases: [Rutina, Revisión, Fraude]
valores:
  rara: 0.05
  recall3: 0.9
  recall1: 0.95
```
:::

## Conexiones

Extiende [[f1-y-f-beta|F1]], la [[precision]] y la [[sensibilidad-o-recall|sensibilidad]] a varias clases a partir de la [[matriz-de-confusion]] de $K \times K$. El promedio micro coincide con la [[exactitud]], y el ponderado es una [[media-ponderada]] de las métricas por clase.

## Formulario

:::formula[Promedio macro]
$$
M^{\text{macro}} = \frac{1}{K}\sum_{c=1}^{K} M^{(c)}
$$

- $K$: número de clases; $M^{(c)}$: métrica de la clase $c$ tratada como positiva.
:::

:::formula[Promedio ponderado]
$$
M^{\text{pond}} = \sum_{c=1}^{K} \frac{n_c}{n} M^{(c)}
$$

- $n_c$: casos de la clase $c$; $n$: total de casos.
:::

:::formula[F1 micro]
$$
F_1^{\text{micro}} = \frac{\sum_{c} VP_c}{n}
$$

- $VP_c$: casos de la clase $c$ bien clasificados; con una etiqueta por caso es la exactitud.
:::
