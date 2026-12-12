---
id: funcion-de-intensidad
titulo: Función de intensidad
titulo_en: Intensity function
alias:
  - intensidad de primer orden
  - densidad de intensidad
  - intensity function
modulo: 10
submodulo: '10.10'
orden: 2
nivel: avanzado
prerrequisitos:
  - procesos-puntuales
  - proceso-de-poisson-no-homogeneo
etiquetas:
  - procesos puntuales
  - intensidad
  - adelgazamiento
  - estadística espacial
resumen: >
  Función λ(x) que da el número esperado de puntos por unidad de área alrededor de x; su integral sobre una
  región es el número esperado de puntos en ella.
formula: '\lambda(\mathbf{x}) = \lim_{|d\mathbf{x}| \to 0} \frac{\mathbb{E}[N(d\mathbf{x})]}{|d\mathbf{x}|}, \qquad \Lambda(B) = \int_B \lambda(\mathbf{x})\,d\mathbf{x}'
visualizacion:
  componente: SpatialPointPattern
  parametros:
    modo: intensidad
    forma: franjas
    puntos: 300
referencias:
  - clave: karlin-taylor
  - clave: ross-procesos
publicado: true
---

## Intuición

En un campo de maíz sembrado en surcos, las malezas brotan sobre todo encima de los surcos, donde la tierra se removió, y casi no aparecen entre ellos. Si se pregunta cuántas malezas hay "por metro cuadrado", la respuesta depende del lugar: es alta sobre el surco y baja entre surcos.

La función de intensidad captura esa variación. Asigna a cada lugar el número esperado de puntos por unidad de área en sus alrededores. Es el análogo espacial de la tasa variable de un proceso de Poisson no homogéneo, y desempeña para los procesos puntuales el papel que la densidad desempeña para una variable aleatoria: integrada sobre una región da el número esperado de puntos ahí.

Hay que distinguir intensidad de probabilidad. La intensidad tiene unidades, puntos por metro cuadrado o llamadas por hora, y puede ser mucho mayor que 1. Solo al multiplicarla por un área muy pequeña da aproximadamente la probabilidad de encontrar un punto ahí.

## Definición

:::definicion[Función de intensidad]
Para un proceso puntual en $A \subseteq \mathbb{R}^d$, la función de intensidad es
$$
\lambda(\mathbf{x}) = \lim_{|d\mathbf{x}| \to 0} \frac{\mathbb{E}[N(d\mathbf{x})]}{|d\mathbf{x}|},
$$
cuando el límite existe, de modo que para toda región $B$
$$
\Lambda(B) = \mathbb{E}[N(B)] = \int_B \lambda(\mathbf{x})\,d\mathbf{x}.
$$
:::

En un proceso de Poisson con intensidad $\lambda(\mathbf{x})$, $N(B) \sim \text{Poisson}(\Lambda(B))$ y los conteos en regiones disjuntas son independientes. Si $\lambda(\mathbf{x}) \le \lambda^*$, se simula por adelgazamiento: se genera un Poisson homogéneo de tasa $\lambda^*$ y cada candidato en $\mathbf{x}$ se conserva con probabilidad $\lambda(\mathbf{x})/\lambda^*$.

:::nota[Qué significa cada símbolo]
- $\lambda(\mathbf{x})$: intensidad en el lugar $\mathbf{x}$, puntos esperados por unidad de área.
- $d\mathbf{x}$: región pequeña alrededor de $\mathbf{x}$; $|d\mathbf{x}|$: su área.
- $N(B)$: número de puntos en $B$.
- $\Lambda(B)$: número esperado de puntos en $B$ (medida de intensidad).
- $A$: región de estudio; $d$: dimensión.
- $\lambda^*$: cota superior de la intensidad, usada para adelgazar.
:::

## Cómo usar la visualización

El fondo sombreado representa la intensidad: más oscuro donde se esperan más puntos. Los candidatos de un Poisson homogéneo de tasa $\lambda^*$ aparecen uno por uno; los que se aceptan con probabilidad $\lambda(x, y)/\lambda^*$ quedan marcados y los descartados se atenúan. La fórmula muestra el número esperado de puntos, la integral de la intensidad, y el panel compara conteos observados y esperados en la mitad oeste y, con las franjas, sobre un surco y entre surcos.

Los controles eligen la forma de la intensidad y su valor máximo.

Experimentos sugeridos:

- Con las franjas, verifica que la fracción aceptada se acerca a 0.5, el promedio de la intensidad relativa.
- Cambia a gradiente y compara los puntos de la mitad oeste con los de la mitad este.
- Sube la intensidad máxima y observa que las franjas se distinguen mejor.

## Ejemplo

Las malezas de una parcela cuadrada de lado 1 tienen intensidad $\lambda(x, y) = 300\,(0.5 + 0.5\sin(6\pi y))$, con tres surcos horizontales.

1. Número esperado total: $\Lambda(A) = 300 \int_0^1 (0.5 + 0.5\sin(6\pi y))\,dy = 300 \cdot 0.5 = 150$.
2. En la franja $0 \le y \le 1/6$ (mitad de un surco): $\int_0^{1/6}(0.5 + 0.5\sin 6\pi y)\,dy = 0.083 + 0.053 = 0.136$, así que se esperan 40.9 malezas.
3. En la franja $1/6 \le y \le 1/3$ (entre surcos): $0.083 - 0.053 = 0.030$, es decir 9.1 malezas.
4. El número en cada franja es Poisson: la probabilidad de no encontrar malezas en la franja entre surcos es $e^{-9.1} = 0.0001$.
5. Para simular, se generan $\text{Poisson}(300)$ candidatos uniformes y se conserva cada uno con probabilidad $0.5 + 0.5\sin(6\pi y)$.

:::figura[El ejemplo de las malezas: de unos 300 candidatos se conservan cerca de 150, concentrados sobre los surcos; el panel compara los conteos sobre el primer surco y entre surcos con los esperados, 40.9 y 9.1.]{componente="SpatialPointPattern"}
```yaml
modo: intensidad
forma: franjas
puntos: 300
semilla: 11
```
:::

## Propiedades

- **Integral igual a media.** $\mathbb{E}[N(B)] = \int_B \lambda$, sin importar si el proceso es de Poisson.
- **Adelgazamiento.** Retener cada punto en $\mathbf{x}$ con probabilidad $p(\mathbf{x})$ multiplica la intensidad por $p(\mathbf{x})$.
- **Superposición.** La intensidad de la unión de procesos independientes es la suma de sus intensidades.
- **Estimación por núcleo.** $\hat{\lambda}(\mathbf{x}) = \sum_i k_h(\mathbf{x} - \mathbf{x}_i)$, con un núcleo $k_h$ de ancho $h$, estima la intensidad a partir de un patrón observado.
- **Estacionariedad.** Un proceso estacionario tiene intensidad constante $\lambda(\mathbf{x}) = \lambda$.

:::figura[Propiedad de adelgazamiento: llamadas de emergencia con un foco en el centro de la ciudad; los candidatos lejanos al centro se descartan casi todos.]{componente="SpatialPointPattern"}
```yaml
modo: intensidad
forma: foco
puntos: 400
```
:::

## Errores comunes

- **Leer la intensidad como probabilidad.** $\lambda(\mathbf{x})$ puede valer cientos; solo $\lambda(\mathbf{x})|d\mathbf{x}|$ aproxima la probabilidad de un punto en una región pequeña.
- **Estimar la intensidad con pocos puntos y ventanas finas.** Con pocos puntos, una estimación muy local refleja el azar del patrón y no la intensidad real.
- **Confundir intensidad variable con interacción.** Un patrón de Poisson no homogéneo se ve agregado aunque sus puntos sean independientes.

:::figura[Error común: estimar con pocos puntos. Con una intensidad máxima de 40 sobre un gradiente hay unos 22 puntos; contados en 36 celdas, la gran mayoría de las celdas queda con 0 o 1 puntos, aunque en el borde este la intensidad es diez veces la del borde oeste.]{componente="SpatialPointPattern"}
```yaml
modo: intensidad
forma: gradiente
puntos: 40
celdas: 6
```
:::

## Conexiones

Es el primer momento de los [[procesos-puntuales]] y generaliza la tasa del [[proceso-de-poisson-no-homogeneo]] al espacio. Cuando la propia intensidad es aleatoria se obtiene el [[proceso-de-cox]]. Su estimación por núcleo es la versión para patrones de la estimación de densidad por núcleo, y su integral es una [[integrales-dobles-y-triples|integral doble]] sobre la región.

## Formulario

:::formula[Definición]
$$
\lambda(\mathbf{x}) = \lim_{|d\mathbf{x}| \to 0}\frac{\mathbb{E}[N(d\mathbf{x})]}{|d\mathbf{x}|}
$$

- $\lambda(\mathbf{x})$: intensidad en el lugar $\mathbf{x}$.
- $d\mathbf{x}$: región pequeña alrededor de $\mathbf{x}$; $|d\mathbf{x}|$: su área.
- $N(d\mathbf{x})$: número de puntos en esa región.
:::

:::formula[Número esperado en una región]
$$
\Lambda(B) = \mathbb{E}[N(B)] = \int_B \lambda(\mathbf{x})\,d\mathbf{x}
$$

- $\Lambda(B)$: medida de intensidad de la región $B$.
- $N(B)$: número de puntos en $B$.
- $\lambda(\mathbf{x})$: intensidad; $\mathbf{x}$: lugar de integración.
:::

:::formula[Adelgazamiento]
$$
P(\text{conservar } \mathbf{x}) = \frac{\lambda(\mathbf{x})}{\lambda^*}, \qquad \lambda(\mathbf{x}) \le \lambda^*
$$

- $\mathbf{x}$: ubicación del candidato.
- $\lambda(\mathbf{x})$: intensidad deseada en $\mathbf{x}$.
- $\lambda^*$: intensidad del Poisson homogéneo de candidatos.
:::

:::formula[Estimador por núcleo]
$$
\hat{\lambda}(\mathbf{x}) = \sum_{i=1}^{n} k_h(\mathbf{x} - \mathbf{x}_i)
$$

- $\hat{\lambda}(\mathbf{x})$: intensidad estimada en $\mathbf{x}$.
- $\mathbf{x}_i$: puntos observados; $n$: su número.
- $k_h$: núcleo de ancho $h$ que integra 1.
:::
