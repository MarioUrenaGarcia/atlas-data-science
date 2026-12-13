---
id: poder-estadistico-en-la-planeacion-de-experimentos
titulo: Poder estadístico en la planeación de experimentos
titulo_en: Statistical power in experimental planning
alias:
  - potencia estadística
  - análisis de potencia
  - tamaño de muestra de un experimento
modulo: 5
submodulo: '5.2'
orden: 22
nivel: intermedio
prerrequisitos:
  - replicacion
  - normal-estandar-y-puntuacion-z
relaciones:
  - tipo: relacionado
    id: calculo-del-tamano-de-muestra
etiquetas:
  - potencia
  - error tipo II
  - tamaño de muestra
  - planeación
resumen: >
  Probabilidad de que un experimento detecte un efecto de un tamaño dado. Se calcula antes de correrlo
  para elegir cuántas unidades por tratamiento hacen falta y evitar experimentos que no pueden encontrar
  lo que buscan.
formula: '1 - \beta \approx \Phi\!\left(\frac{\delta}{\sigma\sqrt{2/n}} - z_{1-\alpha/2}\right), \qquad n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2\sigma^2}{\delta^2}'
visualizacion:
  componente: PowerAnalysis
  parametros:
    modo: potencia
    efecto: 5
    desviacion: 15
    n: 60
    nMaximo: 2000
    alfa: 0.05
    variable: Puntaje de comprensión lectora
    unidad: puntos
referencias:
  - clave: montgomery-doe
    capitulo: '2'
  - clave: wasserman
publicado: true
---

## Intuición

Una secretaría de educación prueba un programa de lectura con 60 alumnos en el grupo del programa y 60 en el de control. Espera una mejora de unos 5 puntos en una prueba cuya desviación estándar es de 15. Al terminar, la diferencia observada es de 3 puntos y no resulta significativa. ¿El programa no sirve, o el experimento era demasiado pequeño para notarlo?

El **poder estadístico** (o potencia) responde esa pregunta antes de empezar: es la probabilidad de que el experimento declare una diferencia significativa si el efecto real es el que se espera. Con 60 alumnos por grupo y un efecto de 5 puntos, el poder es de apenas 45 %: más de la mitad de las veces, un programa que sí funciona parecería inútil. Planear con poder significa elegir el tamaño del experimento para que, si el efecto existe, se detecte con alta probabilidad, típicamente 80 % o 90 %.

## Definición

:::definicion[Poder estadístico]
En una prueba que compara dos tratamientos con nivel de significancia $\alpha$, el **poder** frente a un efecto $\delta$ es la probabilidad de rechazar la hipótesis de que no hay diferencia cuando la diferencia real es $\delta$:
$$
1 - \beta = P(\text{rechazar} \mid \text{efecto} = \delta),
$$
donde $\beta$ es la probabilidad de error tipo II, es decir, de no detectar el efecto.
:::

Para la comparación de dos medias con $n$ unidades por grupo, desviación estándar $\sigma$ y prueba bilateral, la diferencia estimada tiene error estándar $\sigma\sqrt{2/n}$ y, despreciando la cola opuesta,
$$
1 - \beta \approx \Phi\!\left(\frac{\delta}{\sigma\sqrt{2/n}} - z_{1-\alpha/2}\right).
$$
Despejando $n$ para un poder deseado y redondeando hacia arriba:
$$
n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2\sigma^2}{\delta^2}.
$$
El poder crece con $n$, con $\delta$ y con $\alpha$, y disminuye con $\sigma$.

:::nota[Qué significa cada símbolo]
- $\delta$: efecto que se quiere detectar, la diferencia real entre tratamientos.
- $\sigma$: desviación estándar de la respuesta dentro de cada grupo.
- $n$: unidades por grupo.
- $\alpha$: nivel de significancia, la probabilidad de error tipo I.
- $\beta$: probabilidad de error tipo II; $1 - \beta$: poder.
- $\Phi$: función de distribución de la normal estándar; $z_q$: su cuantil $q$.
:::

## Cómo usar la visualización

La curva negra es la distribución de la diferencia estimada si el programa no tuviera efecto, y la azul, si el efecto es el real. Las líneas rojas punteadas son los valores críticos: la zona roja es el riesgo de falso positivo ($\alpha$), la gris el de no detectar el efecto ($\beta$) y la azul el poder. Al reproducir, $n$ crece hasta 60 y las curvas se angostan. Abajo, la curva de poder contra $n$ marca el punto actual.

Experimentos sugeridos:

- Sube $n$ hasta que el poder pase de 80 %: hacen falta unos 142 alumnos por grupo.
- Reduce el efecto a 2.5 puntos: para el mismo poder se necesita el cuádruple de alumnos.
- Cambia $\alpha$ a 0.01 y observa cómo el valor crítico se aleja y el poder baja.

## Ejemplo

Con $\delta = 5$, $\sigma = 15$ y $\alpha = 0.05$:

1. Con $n = 60$: error estándar $15\sqrt{2/60} = 2.74$; $\frac{5}{2.74} = 1.83$; poder $\approx \Phi(1.83 - 1.96) = \Phi(-0.13) = 0.45$.
2. Para poder de 80 %: $z_{0.975} = 1.96$ y $z_{0.80} = 0.84$; $n = \frac{2(1.96 + 0.84)^2 \cdot 225}{25} = \frac{2 \cdot 7.84 \cdot 225}{25} = 141.1$, es decir, 142 alumnos por grupo.
3. Para poder de 90 %: $z_{0.90} = 1.28$; $n = \frac{2(1.96 + 1.28)^2 \cdot 225}{25} = 2 \cdot 3.24^2 \cdot 9 = 188.96$. Con los cuantiles sin redondear, $1.9600 + 1.2816 = 3.2416$, se obtiene 189.13, así que se necesitan 190 alumnos por grupo.
4. Si el efecto real fuera de 10 puntos, con 60 por grupo el poder sería $\Phi(3.65 - 1.96) = 0.95$.

:::figura[Planeación de un ensayo agrícola: detectar 0.3 t/ha de diferencia entre dos variedades con desviación estándar de 0.5 t/ha. Con 20 parcelas por variedad el poder es bajo; hace falta mover n.]{componente="PowerAnalysis"}
```yaml
modo: potencia
efecto: 0.3
desviacion: 0.5
n: 20
nMaximo: 500
alfa: 0.05
variable: Rendimiento
unidad: t/ha
```
:::

## Propiedades

- **El tamaño de muestra crece con el inverso del cuadrado del efecto:** detectar la mitad del efecto requiere cuatro veces más unidades.
- **Reducir $\sigma$ equivale a aumentar $n$:** bloquear, usar medidas repetidas o medir con más precisión aumenta el poder sin más unidades.
- **El poder se calcula antes del experimento**, con un efecto que importa en la práctica, no con el efecto observado después.
- **Si no hay efecto**, la probabilidad de rechazar es exactamente $\alpha$: es el poder frente a $\delta = 0$.

:::figura[Propiedad sin efecto: con δ = 0 las dos curvas coinciden y la probabilidad de rechazar es el nivel de significancia, 5 %.]{componente="PowerAnalysis"}
```yaml
modo: potencia
efecto: 0
desviacion: 15
n: 60
nMaximo: 2000
alfa: 0.05
variable: Puntaje de comprensión lectora
unidad: puntos
```
:::

## Errores comunes

- **Concluir que "no hay efecto" en un experimento con poco poder.** No detectar no es lo mismo que demostrar que no existe.
- **Calcular el poder con el efecto observado** después del experimento ("poder post hoc"): está determinado por el valor p y no agrega información.
- **Usar un efecto optimista para justificar una muestra pequeña.** Si el efecto real es menor, el experimento tendrá poco poder y los resultados significativos tenderán a exagerar el efecto.

:::figura[Error de concluir que no hay efecto con poco poder: con 20 alumnos por grupo, un método que mejora 5 puntos se detecta con probabilidad cercana a 20 %. Cuatro de cada cinco experimentos así no encontrarían nada, aunque el efecto existe.]{componente="PowerAnalysis"}
```yaml
modo: potencia
efecto: 5
n: 20
nMaximo: 400
alfa: 0.05
desviacion: 15
variable: Calificación
unidad: puntos
```
:::

## Conexiones

El poder determina cuánta [[replicacion]] necesita un experimento y se calcula con la [[normal-estandar-y-puntuacion-z|distribución normal estándar]]. Es la contraparte, para comparaciones, del [[calculo-del-tamano-de-muestra]] en encuestas, que fija la precisión en lugar de la probabilidad de detección. Las técnicas que reducen la varianza, como el [[bloqueo]], aumentan el poder; en la experimentación en línea, el mismo cálculo da el efecto mínimo detectable y la duración de un experimento.

## Formulario

:::formula[Poder de la comparación de dos medias]
$$
1 - \beta \approx \Phi\!\left(\frac{\delta}{\sigma\sqrt{2/n}} - z_{1-\alpha/2}\right)
$$

- $1 - \beta$: poder; $\beta$: probabilidad de error tipo II.
- $\delta$: efecto; $\sigma$: desviación estándar; $n$: unidades por grupo.
- $\Phi$: función de distribución normal estándar; $z_{1-\alpha/2}$: valor crítico bilateral; $\alpha$: nivel de significancia.
:::

:::formula[Tamaño por grupo para un poder deseado]
$$
n \approx \frac{2\,(z_{1-\alpha/2} + z_{1-\beta})^2\sigma^2}{\delta^2}
$$

- $n$: unidades por grupo, redondeadas hacia arriba.
- $z_{1-\alpha/2}$: valor crítico bilateral para el nivel $\alpha$; $z_{1-\beta}$: cuantil para el poder deseado, por ejemplo 0.84 para 80 %.
- $\sigma$: desviación estándar; $\delta$: efecto que se quiere detectar.
:::

:::formula[Error estándar de la diferencia]
$$
\operatorname{EE}(\bar{y}_B - \bar{y}_A) = \sigma\sqrt{\frac{2}{n}}
$$

- $\operatorname{EE}$: error estándar; $\bar{y}_A$, $\bar{y}_B$: medias de los dos grupos.
- $\sigma$: desviación estándar de la respuesta; $n$: unidades por grupo. Disminuye con la raíz de $n$.
:::
